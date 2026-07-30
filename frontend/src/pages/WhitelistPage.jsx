import IpListManager from '../components/IpListManager';
import { getWhitelist, addToWhitelist, removeFromWhitelist } from '../services/api';

export default function WhitelistPage() {
  return (
    <div>
      <IpListManager
        title="Whitelisted IPs"
        fetchItems={getWhitelist}
        addItem={(ip, reason) => addToWhitelist(ip, reason)}
        removeItem={(id) => removeFromWhitelist(id)}
        emptyMessage="No whitelisted IPs. Add trusted hosts to suppress false-positive alerts."
      />
    </div>
  );
}
