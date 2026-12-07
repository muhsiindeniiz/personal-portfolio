// Oturum / yetki — demo hesabı her zaman yönetici.
export default {
  rpc: {
    my_panel_access: () => ({ role: "admin", perms: {} }),
  },
};
