import IpListManager from '../components/IpListManager';
import { getBlacklist, addToBlacklist, removeFromBlacklist } from '../services/api';

export default function BlacklistPage() {
  return (
    <div>
      <IpListManager
        title="Blacklisted IPs"
        fetchItems={getBlacklist}
        addItem={(ip, reason) => addToBlacklist(ip, reason)}
        removeItem={(id) => removeFromBlacklist(id)}
        emptyMessage="No blacklisted IPs. Add IP addresses that should trigger instant alerts."
      />
    </div>
  );
}
