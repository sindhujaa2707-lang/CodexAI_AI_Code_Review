import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

interface UpdateNotificationProps {
  show: boolean;
}

export const UpdateNotification = ({ show }: UpdateNotificationProps) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (show) {
      setVisible(true);
      const timer = setTimeout(() => setVisible(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [show]);

  if (!visible) return null;

  return (
    <div
      className="fixed top-16 left-1/2 -translate-x-1/2 z-50 glass-card rounded-lg px-4 py-2 flex items-center gap-2 glow-blue-sm"
      style={{ animation: "notification-slide 0.3s ease-out" }}
    >
      <RefreshCw className="w-3.5 h-3.5 text-primary animate-spin" />
      <span className="text-xs font-medium">🔄 Code updated. Review refreshed.</span>
    </div>
  );
};
