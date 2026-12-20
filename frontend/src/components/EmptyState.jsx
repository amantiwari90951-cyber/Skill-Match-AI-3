import { Inbox } from "lucide-react";

/**
 * Reusable empty, not-found, or error state panel with optional action slot.
 */
export default function EmptyState({ icon, title, description, action = null }) {
  const Icon = icon || Inbox;

  return (
    <div className="empty-panel" role="status">
      <div className="empty-panel__icon" aria-hidden="true">
        <Icon size={24} strokeWidth={1.75} />
      </div>
      <h2 className="empty-panel__title">{title}</h2>
      {description ? <p className="empty-panel__desc">{description}</p> : null}
      {action ? <div className="empty-panel__action">{action}</div> : null}
    </div>
  );
}
