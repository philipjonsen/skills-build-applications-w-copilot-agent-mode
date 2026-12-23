import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { type?: string; minutes?: number; points?: number };

export default function Activities() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    getJson<{ activities: Activity[] }>('/api/activities')
      .then((data) => setActivities(data.activities))
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Unable to load activities'))
      .finally(() => setLoading(false));
  }, []);
  return (
    <CapabilityCard title="Activities" description="Track student activity minutes and points." loading={loading} error={error}>
      {activities.length === 0
        ? <p>No activities found.</p>
        : <div className="table-responsive"><table className="table"><thead><tr><th>Type</th><th>Minutes</th><th>Points</th></tr></thead><tbody>{activities.map((activity, index) => <tr key={index}><td>{activity.type}</td><td>{activity.minutes}</td><td>{activity.points}</td></tr>)}</tbody></table></div>}
    </CapabilityCard>
  );
}
