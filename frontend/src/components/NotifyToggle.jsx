import React, { useState } from "react";
import { Bell, BellRing, BellOff } from "lucide-react";
import { requestNotifyPermission, notifyPermission, notifySupported, notify } from "../lib/notify";
import { toast } from "sonner";

export default function NotifyToggle() {
  const [perm, setPerm] = useState(notifyPermission());
  if (!notifySupported()) return null;

  const enable = async () => {
    const p = await requestNotifyPermission();
    setPerm(p);
    if (p === "granted") {
      notify("Notifications activées ✅", "Tu recevras tes rappels et ton récap hebdomadaire ici.");
      toast.success("Notifications activées");
    } else if (p === "denied") {
      toast.error("Notifications bloquées par le navigateur");
    }
  };

  const granted = perm === "granted";
  const Icon = granted ? BellRing : perm === "denied" ? BellOff : Bell;
  return (
    <button onClick={enable} data-testid="notify-toggle" title={granted ? "Notifications activées" : "Activer les notifications"}
      className={`w-9 h-9 rounded-full flex items-center justify-center border transition-colors ${granted ? "border-[#10B981]/40 text-[#10B981]" : "border-white/10 text-[#94A3B8] hover:text-[#F8FAFC]"}`}>
      <Icon size={17} strokeWidth={1.75} />
    </button>
  );
}
