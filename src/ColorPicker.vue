<template>
  <div class="inline-rich-toolbar" @mousedown.stop>
    <!-- 字体 -->
    <select
      class="tb-select font-select"
      title="字体"
      @mousedown.stop
      @change="onFontChange"
    >
      <option value="">字体</option>
      <option v-for="f in fontOptions" :key="f.label" :value="f.value">
        {{ f.label }}
      </option>
    </select>

    <!-- 字号 -->
    <select
      class="tb-select size-select"
      title="字号"
      @mousedown.stop
      @change="onSizeChange"
    >
      <option value="">字号</option>
      <option v-for="s in sizeOptions" :key="s" :value="s">
        {{ s }}
      </option>
    </select>

    <!-- 文字颜色 -->
    <button
      ref="textColorBtnRef"
      type="button"
      class="tb-icon-btn"
      title="文字颜色"
      @mousedown.prevent
      @click="openPopover('text')"
    >
      <span class="letter-a" :style="{ color: currentTextColor }">A</span>
      <span class="color-line" :style="{ backgroundColor: currentTextColor }"></span>
    </button>

    <!-- 文字背景色 -->
    <button
      ref="bgColorBtnRef"
      type="button"
      class="tb-icon-btn"
      title="文字背景色"
      @mousedown.prevent
      @click="openPopover('bg')"
    >
      <span class="bg-hl" :style="{ backgroundColor: currentBgColor }">A</span>
    </button>

    <!-- 段落对齐 -->
    <select
      class="tb-select align-select"
      title="段落对齐"
      @mousedown.stop
      @change="onAlignChange"
    >
      <option value="">对齐</option>
      <option value="left">左对齐</option>
      <option value="center">居中</option>
      <option value="right">右对齐</option>
      <option value="justify">两端对齐</option>
    </select>

    <!-- 清除样式 -->
    <button
      type="button"
      class="tb-text-btn"
      title="清除选中文字样式"
      @mousedown.prevent
      @click="clearStyles"
    >
      清除
    </button>

    <!-- 颜色/背景弹窗 -->
    <Teleport to="body">
      <div
        v-if="popover.type"
        class="tb-popover"
        :style="popover.style"
        @mousedown.prevent
      >
        <div class="pop-title">
          {{ popover.type === 'text' ? '文字颜色' : '文字背景色' }}
        </div>

        <div class="swatch-grid">
          <button
            v-for="c in (popover.type === 'text' ? presetColors : presetBgColors)"
            :key="c"
            type="button"
            class="swatch-btn"
            :style="{ backgroundColor: c }"
            :title="c"
            @mousedown.prevent
            @click="selectPresetColor(c)"
          ></button>
        </div>

        <div class="pop-custom">
          <input
            v-model="customColor"
            type="color"
            class="color-input"
            @mousedown.stop
          />
          <button
            type="button"
            class="pop-apply-btn"
            @mousedown.prevent
            @click="applyCustomColor"
          >
            应用
          </button>
          <button
            v-if="popover.type === 'bg'"
            type="button"
            class="pop-clear-btn"
            @mousedown.prevent
            @click="applyBgColor('transparent')"
          >
            无背景
          </button>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, reactive, getCurrentInstance, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  insertSnippet: {
    type: Function,
    default: null,
  },
});

const instance = getCurrentInstance();

const textColorBtnRef = ref(null);
const bgColorBtnRef = ref(null);

const currentTextColor = ref('#e74c3c');
const currentBgColor = ref('#fff3cd');
const customColor = ref('#e74c3c');

const popover = reactive({
  type: '',
  style: {},
});

let lastSelection = null;

const presetColors = [
  '#e74c3c', '#e67e22', '#f1c40f', '#2ecc71',
  '#1abc9c', '#3498db', '#9b59b6', '#2c3e50',
  '#000000', '#666666',
];

const presetBgColors = [
  '#fff3cd', '#d1ecf1', '#d4edda', '#f8d7da',
  '#e2e3e5', '#ffe0b2', '#f3e5f5', '#e8f5e9',
];

const fontOptions = [
  { label: '微软雅黑', value: "'Microsoft YaHei', sans-serif" },
  { label: '宋体', value: 'SimSun, serif' },
  { label: '楷体', value: 'KaiTi, serif' },
  { label: '黑体', value: 'SimHei, sans-serif' },
  { label: '仿宋', value: 'FangSong, serif' },
  { label: '等宽', value: "Consolas, Monaco, 'Courier New', monospace" },
];

const sizeOptions = [
  '12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px',
];

function getCodeMirror6View() {
  const editorEl = document.querySelector('.cm-editor');
  if (editorEl && editorEl.cmView && editorEl.cmView.view) {
    return editorEl.cmView.view;
  }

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

function captureSelection() {
  const view = getCodeMirror6View();
  if (!view) return;
  const main = view.state.selection.main;
  if (main.from !== main.to) {
    lastSelection = { from: main.from, to: main.to };
  }
}

function getSelectionRange(view) {
  const main = view.state.selection.main;
  if (main.from !== main.to) {
    lastSelection = { from: main.from, to: main.to };
    return { from: main.from, to: main.to };
  }
  if (
    lastSelection &&
    lastSelection.from !== lastSelection.to &&
    lastSelection.to <= view.state.doc.length
  ) {
    return { ...lastSelection };
  }
  return { from: main.from, to: main.to };
}

function updatePopoverPosition(btnEl) {
  if (!btnEl) return;
  const rect = btnEl.getBoundingClientRect();
  const width = 190;
  const left = Math.min(rect.left, window.innerWidth - width - 10);
  const top = Math.min(rect.bottom + 6, window.innerHeight - 180);
  popover.style = {
    position: 'fixed',
    left: `${Math.max(8, left)}px`,
    top: `${Math.max(8, top)}px`,
    width: `${width}px`,
    zIndex: 2147483000,
  };
}

function openPopover(type) {
  captureSelection();
  if (popover.type === type) {
    popover.type = '';
    return;
  }
  popover.type = type;
  if (type === 'text') {
    customColor.value = currentTextColor.value;
    updatePopoverPosition(textColorBtnRef.value);
  } else {
    customColor.value = currentBgColor.value;
    updatePopoverPosition(bgColorBtnRef.value);
  }
}

function closePopover() {
  popover.type = '';
}

function handleGlobalMouseDown(e) {
  if (!popover.type) return;
  const el = document.querySelector('.tb-popover');
  if (el && el.contains(e.target)) return;
  if (
    textColorBtnRef.value?.contains(e.target) ||
    bgColorBtnRef.value?.contains(e.target)
  ) {
    return;
  }
  closePopover();
}

function handleEditorMouseOrKey() {
  captureSelection();
}

onMounted(() => {
  document.addEventListener('mousedown', handleGlobalMouseDown, true);
  document.addEventListener('mouseup', handleEditorMouseOrKey, true);
  document.addEventListener('touchend', handleEditorMouseOrKey, true);
  document.addEventListener('keyup', handleEditorMouseOrKey, true);
});

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleGlobalMouseDown, true);
  document.removeEventListener('mouseup', handleEditorMouseOrKey, true);
  document.removeEventListener('touchend', handleEditorMouseOrKey, true);
  document.removeEventListener('keyup', handleEditorMouseOrKey, true);
});

function wrapInlineMultiline(selected, prefix, suffix) {
  return selected
    .split(/\r?\n/)
    .map((line) => {
      if (!line.trim()) return line;
      const match = line.match(
        /^(\s*(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+\.\s+)?)(.*)$/
      );
      const lead = match?.[1] || '';
      const content = match?.[2] || line;
      if (!content.trim()) return line;
      return `${lead}${prefix}${content}${suffix}`;
    })
    .join('\n');
}

function wrapAlignLine(line, align) {
  if (!line.trim()) return line;

  const indentMatch = line.match(/^(\s*)(.*)$/);
  const indent = indentMatch?.[1] || '';
  const rest = indentMatch?.[2] || line;

  if (/^<p\b[^>]*>.*<\/p>$/i.test(rest)) {
    return `${indent}${rest.replace(/^<p\b[^>]*>/i, `<p style="text-align: ${align};">`)}`;
  }

  const hMatch = rest.match(/^(#{1,6})\s+(.*)$/);
  if (hMatch) {
    const level = hMatch[1].length;
    return `${indent}<h${level} style="text-align: ${align};">${hMatch[2]}</h${level}>`;
  }

  if (/^(>|[-*+]\s|\d+\.\s)/.test(rest)) {
    return line;
  }

  return `${indent}<p style="text-align: ${align};">${rest}</p>`;
}

function wrapAlignMultiline(selected, align) {
  return selected
    .split(/\r?\n/)
    .map((line) => wrapAlignLine(line, align))
    .join('\n');
}

function insertTextWithCM6(view, transform) {
  const { from, to } = getSelectionRange(view);

  if (from !== to) {
    const selected = view.state.sliceDoc(from, to);
    const insertText = transform(selected);
    view.dispatch({
      changes: { from, to, insert: insertText },
      selection: {
        anchor: from,
        head: from + insertText.length,
      },
      scrollIntoView: true,
    });
    lastSelection = null;
    view.focus();
    return true;
  }

  const insertText = transform('');
  if (!insertText) return true;

  // 关键：找到闭合标签 </span> 或 </p> 的位置，把光标放到 > 和 < 中间
  const closeIdx = insertText.indexOf('</');
  const cursorOffset = closeIdx !== -1 ? closeIdx : insertText.length;
  const cursorPos = from + cursorOffset;

  view.dispatch({
    changes: { from, to: from, insert: insertText },
    selection: { anchor: cursorPos },
    scrollIntoView: true,
  });
  lastSelection = null;
  view.focus();
  return true;
}

function insertWithCM5(transform) {
  const el = document.querySelector('.CodeMirror');
  const cm = el && el.CodeMirror;
  if (!cm) return false;

  const selected = cm.getSelection();
  const insertText = transform(selected || '');
  cm.replaceSelection(insertText);
  cm.focus();
  return true;
}

function insertWithTextarea(transform) {
  const textarea =
    document.activeElement?.tagName === 'TEXTAREA'
      ? document.activeElement
      : document.querySelector('textarea');
  if (!textarea) return false;

  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const selected = textarea.value.slice(start, end);
  const insertText = transform(selected || '');

  const closeIdx = insertText.indexOf('</');
  const cursorOffset = selected ? insertText.length : (closeIdx !== -1 ? closeIdx : insertText.length);

  textarea.setRangeText(insertText, start, end, 'end');
  textarea.setSelectionRange(start + cursorOffset, start + cursorOffset);
  textarea.focus();
  return true;
}

function runInsert(transform) {
  const view = getCodeMirror6View();
  if (view && insertTextWithCM6(view, transform)) {
    return;
  }
  if (insertWithCM5(transform)) {
    return;
  }
  if (insertWithTextarea(transform)) {
    return;
  }
  if (props.insertSnippet) {
    props.insertSnippet(transform(''));
  }
}

function applyInlineStyle(styleRule) {
  const prefix = `<span style="${styleRule}">`;
  const suffix = '</span>';

  runInsert((selected) => {
    if (!selected) {
      return `${prefix}${suffix}`;
    }
    return wrapInlineMultiline(selected, prefix, suffix);
  });
}

function applyTextColor(color) {
  currentTextColor.value = color;
  applyInlineStyle(`color: ${color};`);
}

function applyBgColor(color) {
  currentBgColor.value = color;
  applyInlineStyle(`background-color: ${color};`);
}

function selectPresetColor(color) {
  if (popover.type === 'text') {
    applyTextColor(color);
  } else if (popover.type === 'bg') {
    applyBgColor(color);
  }
  closePopover();
}

function applyCustomColor() {
  const color = customColor.value;
  if (popover.type === 'text') {
    applyTextColor(color);
  } else if (popover.type === 'bg') {
    applyBgColor(color);
  }
  closePopover();
}

function onFontChange(e) {
  const value = e.target.value;
  e.target.value = '';
  if (!value) return;
  applyInlineStyle(`font-family: ${value};`);
}

function onSizeChange(e) {
  const value = e.target.value;
  e.target.value = '';
  if (!value) return;
  applyInlineStyle(`font-size: ${value};`);
}

function onAlignChange(e) {
  const value = e.target.value;
  e.target.value = '';
  if (!value) return;
  runInsert((selected) => {
    if (!selected) {
      return `<p style="text-align: ${value};"></p>`;
    }
    return wrapAlignMultiline(selected, value);
  });
}

function clearStyles() {
  runInsert((selected) => {
    if (!selected) return '';
    return selected
      .replace(/<\/?span\b[^>]*>/gi, '')
      .replace(/^(\s*)<p\b[^>]*>(.*)<\/p>$/gim, '$1$2')
      .replace(/^(\s*)<h([1-6])\b[^>]*>(.*)<\/h\2>$/gim, (_, indent, level, content) => {
        return `${indent}${'#'.repeat(Number(level))} ${content}`;
      });
  });
}
</script>

<style scoped>
.inline-rich-toolbar {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  vertical-align: middle;
}

.tb-select {
  height: 26px;
  font-size: 12px;
  color: #374151;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  padding: 0 4px;
  cursor: pointer;
  outline: none;
}

.font-select {
  width: 76px;
}

.size-select {
  width: 56px;
}

.align-select {
  width: 64px;
}

.tb-icon-btn {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 26px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.tb-icon-btn:hover {
  background: rgba(0, 0, 0, 0.06);
}

.letter-a {
  font-size: 13px;
  font-weight: 700;
  line-height: 14px;
}

.color-line {
  width: 16px;
  height: 3px;
  border-radius: 1px;
}

.bg-hl {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  font-size: 12px;
  font-weight: 700;
  color: #111827;
  border-radius: 3px;
  border: 1px solid rgba(0, 0, 0, 0.12);
}

.tb-text-btn {
  height: 26px;
  padding: 0 6px;
  font-size: 12px;
  color: #4b5563;
  background: transparent;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.tb-text-btn:hover {
  background: rgba(0, 0, 0, 0.06);
}

.tb-popover {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 8px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.16);
  color: #111827;
}

.pop-title {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 6px;
}

.swatch-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 8px;
}

.swatch-btn {
  width: 22px;
  height: 22px;
  padding: 0;
  border: 1px solid rgba(0, 0, 0, 0.15);
  border-radius: 4px;
  cursor: pointer;
}

.pop-custom {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
}

.color-input {
  width: 34px;
  height: 26px;
  padding: 0;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  background: transparent;
  cursor: pointer;
}

.pop-apply-btn,
.pop-clear-btn {
  height: 26px;
  padding: 0 8px;
  font-size: 12px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.pop-apply-btn {
  background: #111827;
  color: #fff;
}

.pop-clear-btn {
  background: #e5e7eb;
  color: #111827;
}
</style>
