<template>
  <div class="color-picker-wrapper">
    <button
      type="button"
      class="color-btn"
      title="字体颜色"
      @mousedown.prevent
      @click="showPicker = !showPicker"
    >
      🎨
    </button>

    <div
      v-if="showPicker"
      class="color-panel"
      @mousedown.prevent
    >
      <button
        v-for="c in presetColors"
        :key="c"
        type="button"
        class="color-swatch"
        :style="{ backgroundColor: c }"
        :title="c"
        @mousedown.prevent
        @click="applyColor(c)"
      ></button>

      <div class="custom-row">
        <input
          v-model="customColor"
          type="color"
          class="custom-color-input"
        />
        <button
          type="button"
          class="apply-custom-btn"
          @mousedown.prevent
          @click="applyColor(customColor)"
        >
          应用
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, getCurrentInstance } from 'vue';

const props = defineProps({
  insertSnippet: {
    type: Function,
    default: null,
  },
});

const instance = getCurrentInstance();
const showPicker = ref(false);
const customColor = ref('#e74c3c');

const presetColors = [
  '#e74c3c', // 红
  '#e67e22', // 橙
  '#f1c40f', // 黄
  '#2ecc71', // 绿
  '#1abc9c', // 青
  '#3498db', // 蓝
  '#9b59b6', // 紫
  '#2c3e50', // 深灰
];

// 获取 CodeMirror 6 EditorView
function getCodeMirror6View() {
  const content =
    document.querySelector('.cm-editor .cm-content') ||
    document.querySelector('.cm-content');

  if (content && content.cmView && content.cmView.view) {
    return content.cmView.view;
  }

  if (props.editor && typeof props.editor.dispatch === 'function') {
    return props.editor;
  }

  const attrs = instance?.attrs || {};
  if (attrs.editor && typeof attrs.editor.dispatch === 'function') {
    return attrs.editor;
  }

  return null;
}

// 用 CodeMirror 6 插入并精准定位光标
function insertWithCM6(view, prefix, suffix) {
  const main = view.state.selection.main;
  const { from, to } = main;

  if (from !== to) {
    // 有选中文字：包裹选中内容
    const selected = view.state.sliceDoc(from, to);
    const insertText = `${prefix}${selected}${suffix}`;
    view.dispatch({
      changes: { from, to, insert: insertText },
      selection: {
        anchor: from + prefix.length,
        head: from + prefix.length + selected.length,
      },
      scrollIntoView: true,
    });
    view.focus();
    return true;
  }

  // 没选中文字：插入空标签，把光标放进标签中间
  const insertText = `${prefix}${suffix}`;
  const cursorPos = from + prefix.length;

  view.dispatch({
    changes: { from, to: from, insert: insertText },
    selection: { anchor: cursorPos },
    scrollIntoView: true,
  });
  view.focus();
  return true;
}

// 兼容 CodeMirror 5
function insertWithCM5(prefix, suffix) {
  const el = document.querySelector('.CodeMirror');
  const cm = el && el.CodeMirror;
  if (!cm) return false;

  const selected = cm.getSelection();
  if (selected) {
    cm.replaceSelection(`${prefix}${selected}${suffix}`);
  } else {
    cm.replaceSelection(`${prefix}${suffix}`);
    const cursor = cm.getCursor();
    cm.setCursor({ line: cursor.line, ch: cursor.ch - suffix.length });
  }
  cm.focus();
  return true;
}

// 兼容普通 textarea
function insertWithTextarea(prefix, suffix) {
  const textarea =
    document.activeElement?.tagName === 'TEXTAREA'
      ? document.activeElement
      : document.querySelector('textarea');

  if (!textarea) return false;

  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selected = textarea.value.slice(start, end);
  const insertText = selected
    ? `${prefix}${selected}${suffix}`
    : `${prefix}${suffix}`;
  const cursorPos = selected
    ? start + insertText.length
    : start + prefix.length;

  textarea.setRangeText(insertText, start, end, 'end');
  textarea.setSelectionRange(cursorPos, cursorPos);
  textarea.focus();
  return true;
}

function applyColor(color) {
  const prefix = `<span style="color: ${color};">`;
  const suffix = `</span>`;

  // 1. 优先 CodeMirror 6（Rin 编辑器使用的方案）
  const view = getCodeMirror6View();
  if (view && insertWithCM6(view, prefix, suffix)) {
    showPicker.value = false;
    return;
  }

  // 2. 尝试 CodeMirror 5
  if (insertWithCM5(prefix, suffix)) {
    showPicker.value = false;
    return;
  }

  // 3. 尝试 textarea
  if (insertWithTextarea(prefix, suffix)) {
    showPicker.value = false;
    return;
  }

  // 4. 最后回退到插件插槽提供的 insertSnippet
  const selected = window.getSelection()?.toString() || '';
  if (props.insertSnippet) {
    props.insertSnippet(`${prefix}${selected}\u200B${suffix}`);
  }

  showPicker.value = false;
}
</script>

<style scoped>
.color-picker-wrapper {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.color-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
  padding: 4px 8px;
  border-radius: 4px;
}

.color-btn:hover {
  background: rgba(0, 0, 0, 0.06);
}

.color-panel {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 4px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  width: 150px;
  z-index: 9999;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.color-swatch {
  width: 24px;
  height: 24px;
  border: 1px solid rgba(0, 0, 0, 0.1);
  border-radius: 4px;
  cursor: pointer;
  padding: 0;
}

.custom-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
}

.custom-color-input {
  flex: 1;
  height: 26px;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
}

.apply-custom-btn {
  height: 26px;
  padding: 0 8px;
  font-size: 12px;
  border: none;
  border-radius: 4px;
  background: #111827;
  color: #fff;
  cursor: pointer;
}
</style>
