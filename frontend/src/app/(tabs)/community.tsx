import { Users } from 'lucide-react-native';

import FeatureScreen from '@/components/layout/FeatureScreen';

export default function CommunityScreen() {
  return (
    <FeatureScreen
      title="Community"
      subtitle="Connect, collaborate and grow together."
      icon={Users}
      heading="Stronger together"
      description="Join farming communities, exchange knowledge, ask questions and connect with agricultural experts across Nepal."
    />
  );
}