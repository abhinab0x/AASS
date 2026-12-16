import { Bell } from 'lucide-react-native';

import FeatureScreen from '@/components/layout/FeatureScreen';

export default function NotificationsScreen() {
  return (
    <FeatureScreen
      title="Notifications"
      subtitle="Stay connected with what matters."
      icon={Bell}
      heading="Never miss an update"
      description="Your community interactions, farming updates, important alerts and agricultural recommendations will appear here."
    />
  );
}