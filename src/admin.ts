import { defineAdminPlugin } from "@openrin/plugin-kernel/admin";
import ColorPicker from "./ColorPicker.vue";

function installMobileFilePickerPatch() {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const w = window as any;
  if (w.__rinFilePickerPatched) return;
  w.__rinFilePickerPatched = true;

  // 只在手机/平板上放宽，桌面端保持原样
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(
    navigator.userAgent || ""
  );
  if (!isMobile) return;

  const patchInput = (input: HTMLInputElement | null) => {
    try {
      if (!input || input.type !== "file") return;
      const accept = (input.accept || "").toLowerCase();
      if (accept.includes("image") || accept.includes("video")) {
        input.accept = "*/*";
      }
    } catch {}
  };

  // 拦截动态创建后直接 input.click() 的情况
  const origClick = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function (...args: any[]) {
    patchInput(this as HTMLInputElement);
    return origClick.apply(this, args as any);
  };

  // 兼容 showPicker()
  if (typeof (HTMLInputElement.prototype as any).showPicker === "function") {
    const origShowPicker = (HTMLInputElement.prototype as any).showPicker;
    (HTMLInputElement.prototype as any).showPicker = function (...args: any[]) {
      patchInput(this as HTMLInputElement);
      return origShowPicker.apply(this, args);
    };
  }

  // 拦截已经挂到页面上的 input
  const patchAll = () => {
    document
      .querySelectorAll<HTMLInputElement>('input[type="file"]')
      .forEach(patchInput);
  };

  const observer = new MutationObserver(() => patchAll());
  const start = () => {
    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
      patchAll();
    } else {
      setTimeout(start, 300);
    }
  };
  start();
}

export default defineAdminPlugin({
  id: "font-color",
  inject: ["admin"],
  apply(ctx) {
    installMobileFilePickerPatch();

    const admin = ctx.require("admin");

    ctx.onDispose(
      admin.addSlot("editor:toolbar", {
        id: "font-color:toolbar",
        component: ColorPicker,
        order: 50,
      })
    );
  },
});
