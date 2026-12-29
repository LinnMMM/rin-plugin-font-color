import { defineAdminPlugin } from "@openrin/plugin-kernel/admin";
import ColorPicker from "./ColorPicker.vue";

export default defineAdminPlugin({
  id: "font-color",
  inject: ["admin"],
  apply(ctx) {
    const admin = ctx.require("admin");

    ctx.onDispose(
      admin.addSlot("editor:toolbar", {
        id: "font-color:toolbar",
        component: ColorPicker,
        order: 50,
      }),
    );
  },
});
